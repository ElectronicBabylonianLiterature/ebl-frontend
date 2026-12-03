import React, { useEffect, useState } from 'react'
import type { FindspotService } from 'fragmentarium/application/FindspotService'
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

export default function TabletFindspotMap({
  findspotId,
  expectedSiteId,
  findspotService,
  isFindspotUncertain,
}: Props): JSX.Element | null {
  const [loaded, setLoaded] = useState<LoadedPreview | null>(null)

  useEffect(() => {
    let ignore = false

    async function loadPreview(): Promise<void> {
      try {
        const location = await findspotService.fetchMapLocation(findspotId)
        if (
          ignore ||
          !location ||
          (expectedSiteId != null && location.siteId !== expectedSiteId)
        )
          return

        const { loadExcavationPolygonIndex, resolveExcavationAreaGroup } =
          await import('map/domain/excavationPolygonIndex')
        if (ignore) return

        const index = await loadExcavationPolygonIndex()
        if (ignore) return
        const group = resolveExcavationAreaGroup(
          index,
          location.siteSlug,
          location.polygonIds,
        )
        if (!group) return

        const { default: Preview } =
          await import('fragmentarium/ui/info/TabletFindspotMapPreview')
        if (!ignore) {
          setLoaded({
            Preview,
            props: { location, ...group },
            service: findspotService,
          })
        }
      } catch {
        // The metadata panel remains usable if optional map assets cannot load.
      }
    }

    void loadPreview()
    return () => {
      ignore = true
    }
  }, [findspotId, expectedSiteId, findspotService])

  if (
    loaded?.props.location.findspotId !== findspotId ||
    (expectedSiteId != null &&
      loaded.props.location.siteId !== expectedSiteId) ||
    loaded.service !== findspotService
  )
    return null

  const { Preview, props } = loaded
  return <Preview {...props} isFindspotUncertain={isFindspotUncertain} />
}
