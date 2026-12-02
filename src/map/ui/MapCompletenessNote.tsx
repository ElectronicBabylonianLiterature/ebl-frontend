import React, { useId, useState } from 'react'
import {
  EXCAVATION_AREA_NOTE,
  FRAGMENT_ACCESS_NOTE,
} from 'map/domain/mapResearchLabels'
export default function MapCompletenessNote(): JSX.Element {
  const [isExpanded, setIsExpanded] = useState(false)
  const bodyId = useId()

  return (
    <div className="map-precision-note">
      <button
        type="button"
        className="map-precision-note__toggle"
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? bodyId : undefined}
        onClick={() => setIsExpanded((current) => !current)}
      >
        How to read these counts
      </button>
      {isExpanded ? (
        <p id={bodyId} className="map-precision-note__body">
          {FRAGMENT_ACCESS_NOTE} {EXCAVATION_AREA_NOTE}
        </p>
      ) : null}
    </div>
  )
}
