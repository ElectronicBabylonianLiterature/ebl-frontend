export type MapPanelId =
  | 'visualization'
  | 'measurement'
  | 'spatial-search'
  | 'historical-maps'
  | 'export'
  | 'terrain'
  | 'research-filters'

export type ActiveMapPanel = MapPanelId | null

export function toggledPanel(
  current: ActiveMapPanel,
  requested: MapPanelId,
): ActiveMapPanel {
  return current === requested ? null : requested
}
