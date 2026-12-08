import React, { useEffect, useState } from 'react'
import type { FindspotService } from 'fragmentarium/application/FindspotService'
import type { FindspotMapLocation } from 'fragmentarium/domain/findspotMapLocation'
import type TabletFindspotMapPreview from 'fragmentarium/ui/info/TabletFindspotMapPreview'

interface Props {
  readonly findspotId: number
  readonly expectedSiteId?: string | null
  readonly findspotService: FindspotService
  readonly isFindspotUncertain?: boolean | null
}

interface LoadedPreview {
  readonly Preview: typeof TabletFindspotMapPreview
  readonly props: React.ComponentProps<typeof TabletFindspotMapPreview>
  readonly service: FindspotService
}

type PreviewQuery = Omit<Props, 'isFindspotUncertain'>
type IsCancelled = () => boolean

function matchesSite(siteId: string, expectedSiteId?: string | null): boolean {
  return expectedSiteId == null || expectedSiteId === siteId
}

async function loadPreviewGeometry(
  location: FindspotMapLocation,
  isCancelled: IsCancelled,
) {
  const { loadExcavationPolygonIndex, resolveExcavationAreaGroup } =
    await import('map/domain/excavationPolygonIndex')
  if (isCancelled()) return null
  const index = await loadExcavationPolygonIndex()
  return isCancelled()
    ? null
    : resolveExcavationAreaGroup(index, location.siteSlug, location.polygonIds)
}

async function loadPreview(
  { findspotId, expectedSiteId, findspotService }: PreviewQuery,
  isCancelled: IsCancelled,
): Promise<LoadedPreview | null> {
  const location = await findspotService.fetchMapLocation(findspotId)
  if (
    isCancelled() ||
    !location ||
    !matchesSite(location.siteId, expectedSiteId)
  )
    return null

  const group = await loadPreviewGeometry(location, isCancelled)
  if (!group || isCancelled()) return null

  const { default: Preview } =
    await import('fragmentarium/ui/info/TabletFindspotMapPreview')
  return { Preview, props: { location, ...group }, service: findspotService }
}

function currentPreview(
  loaded: LoadedPreview | null,
  query: PreviewQuery,
): LoadedPreview | null {
  if (!loaded || loaded.service !== query.findspotService) return null
  const { location } = loaded.props
  return location.findspotId === query.findspotId &&
    matchesSite(location.siteId, query.expectedSiteId)
    ? loaded
    : null
}

export default function TabletFindspotMap({
  findspotId,
  expectedSiteId,
  findspotService,
  isFindspotUncertain,
}: Props): JSX.Element | null {
  const [loaded, setLoaded] = useState<LoadedPreview | null>(null)

  useEffect(() => {
    let cancelled = false
    void loadPreview(
      { findspotId, expectedSiteId, findspotService },
      () => cancelled,
    ).then(
      (preview) => {
        if (!cancelled && preview) setLoaded(preview)
      },
      () => undefined,
    )
    return () => {
      cancelled = true
    }
  }, [findspotId, expectedSiteId, findspotService])

  const preview = currentPreview(loaded, {
    findspotId,
    expectedSiteId,
    findspotService,
  })
  if (!preview) return null
  const { Preview, props } = preview
  return <Preview {...props} isFindspotUncertain={isFindspotUncertain} />
}
