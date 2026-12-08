import React from 'react'
import { Fragment, Script } from 'fragmentarium/domain/fragment'
import type { Archaeology } from 'fragmentarium/domain/archaeology'
import 'fragmentarium/ui/info/Details.sass'
import GenreSelection from 'fragmentarium/ui/info/GenreEditor'
import { Genres } from 'fragmentarium/domain/Genres'
import ScriptSelection from 'fragmentarium/ui/info/ScriptSelection'
import DateSelection from 'chronology/application/DateSelection'
import FragmentService from 'fragmentarium/application/FragmentService'
import type { FindspotService } from 'fragmentarium/application/FindspotService'
import { isMapFindspotId } from 'fragmentarium/domain/findspotMapData'
import { findMapSiteByDataParam } from 'fragmentarium/domain/mapSites'
import TabletFindspotMap from 'fragmentarium/ui/info/TabletFindspotMap'
import { MesopotamianDate } from 'chronology/domain/Date'
import DatesInTextSelection from 'chronology/ui/DateEditor/DatesInTextSelection'
import FragmentDossierRecordsDisplay from 'dossiers/ui/DossiersDisplay'
import DossiersService from 'dossiers/application/DossiersService'
import {
  Accession,
  Collection,
  Excavation,
  ExcavationDate,
  Joins,
  Measurements,
  MuseumName,
  Provenance,
} from 'fragmentarium/ui/info/DetailsFields'

export { formatMeasurements } from 'fragmentarium/ui/info/DetailsFields'

interface DetailsProps {
  readonly fragment: Fragment
  readonly updateGenres: (genres: Genres) => void
  readonly updateScript: (script: Script) => Promise<Fragment>
  readonly updateDate: (date?: MesopotamianDate) => Promise<Fragment>
  readonly updateDatesInText: (
    datesInText: readonly MesopotamianDate[],
  ) => Promise<Fragment>
  readonly fragmentService: FragmentService
  readonly findspotService: FindspotService
  readonly dossiersService: DossiersService
}

function previewFindspot(archaeology: Archaeology | undefined): {
  readonly findspotId: number
  readonly expectedSiteId?: string | null
} | null {
  const { findspotId, siteId: tabletSiteId, findspot } = archaeology ?? {}
  if (tabletSiteId === undefined || !isMapFindspotId(findspotId)) return null
  const embeddedFindspotId = findspot?.id
  if (embeddedFindspotId !== undefined && embeddedFindspotId !== findspotId)
    return null

  const findspotSiteId = findspot?.siteId
  const expectedSiteId = tabletSiteId ?? findspotSiteId
  const conflicts = [tabletSiteId, findspotSiteId].some(
    (id) => id != null && id !== expectedSiteId,
  )
  if (conflicts) return null
  return expectedSiteId == null || findMapSiteByDataParam(expectedSiteId)
    ? { findspotId, expectedSiteId }
    : null
}

function Details({
  fragment,
  updateGenres,
  updateScript,
  updateDate,
  updateDatesInText,
  fragmentService,
  findspotService,
  dossiersService,
}: DetailsProps): JSX.Element {
  const findspotString = fragment.archaeology?.findspot?.toString()
  const isFindspotUncertain = fragment.archaeology?.isFindspotUncertain
  const findspotDisplay = findspotString
    ? `${findspotString}${isFindspotUncertain ? ' (?)' : ''}`
    : null
  const findspot = previewFindspot(fragment.archaeology)
  return (
    <ul className="Details">
      <li className="Details__item">
        <MuseumName fragment={fragment} />
      </li>
      <li className="Details__item">
        <Collection fragment={fragment} />
      </li>
      <li className="Details__item">
        <Joins fragment={fragment} />
      </li>
      <li className="Details__item Details-item--extra-margin">
        <Measurements fragment={fragment} />
      </li>
      <li className="Details__item">
        <Accession fragment={fragment} />
      </li>
      <li className="Details__item">
        <Provenance fragment={fragment} />
        <ul className="Details__item--provenance">
          <li>
            <Excavation fragment={fragment} />
          </li>
          {fragment.archaeology?.date && (
            <li>
              <ExcavationDate fragment={fragment} />
            </li>
          )}
          <li>{`Findspot: ${findspotDisplay || '-'}`}</li>
        </ul>
        {findspot && (
          <TabletFindspotMap
            key={`${fragment.number}:${findspot.findspotId}:${findspot.expectedSiteId ?? ''}`}
            {...findspot}
            findspotService={findspotService}
            isFindspotUncertain={isFindspotUncertain}
          />
        )}
      </li>
      <li className="Details__item">
        <FragmentDossierRecordsDisplay
          dossiersService={dossiersService}
          fragment={fragment}
        />
      </li>
      {fragment.acquisitions.map((acquisition, index) => (
        <li className="Details__item" key={index}>
          Acquisition: From {acquisition.toString()}
        </li>
      ))}
      <li className="Details__item">
        <GenreSelection
          fragment={fragment}
          updateGenres={updateGenres}
          fragmentService={fragmentService}
        />
      </li>
      <li className="Details__item">
        <ScriptSelection
          fragment={fragment}
          updateScript={updateScript}
          fragmentService={fragmentService}
        />
      </li>
      <li className="Details__item">
        <DateSelection
          dateProp={fragment?.date}
          updateDate={(date) => updateDate(date)}
        />
      </li>
      <li className="Details__item">
        <DatesInTextSelection
          datesInText={fragment?.datesInText ? fragment?.datesInText : []}
          updateDatesInText={updateDatesInText}
        />
      </li>
    </ul>
  )
}

export default Details
