import React, { useContext, useId } from 'react'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'

import AppContent from 'common/ui/AppContent'
import CuneiformFragment from 'fragmentarium/ui/fragment/CuneiformFragment'
import FragmentPager from 'fragmentarium/ui/fragment/FragmentPager'
import withData from 'http/withData'
import { Fragment } from 'fragmentarium/domain/fragment'
import Folio from 'fragmentarium/domain/Folio'
import { Link } from 'react-router-dom'
import { Button, ButtonGroup, OverlayTrigger, Tooltip } from 'react-bootstrap'
import {
  createFragmentCanonicalUrl,
  createFragmentUrl,
} from 'fragmentarium/ui/FragmentLink'
import { SectionCrumb, TextCrumb } from 'common/ui/Breadcrumbs'
import Download from 'fragmentarium/ui/fragment/Download'
import SubmitCorrectionsButton from 'common/ui/SubmitCorrectionsButton'
import WordService from 'dictionary/application/WordService'
import FragmentService from 'fragmentarium/application/FragmentService'
import FragmentSearchService from 'fragmentarium/application/FragmentSearchService'
import { Session } from 'auth/Session'
import { HeadTags } from 'router/head'
import { FindspotService } from 'fragmentarium/application/FindspotService'
import AfoRegisterService from 'afo-register/application/AfoRegisterService'
import DossiersService from 'dossiers/application/DossiersService'

function tagSignsDisabledReason(
  session: Session,
  mediaAvailable: boolean,
  summary: Fragment['mediaSummary'],
): string | undefined {
  if (
    !session.isAllowedToReadFragments() ||
    !session.isAllowedToAnnotateFragments()
  ) {
    return 'Tagging signs requires permission to read and annotate fragments.'
  }
  if (!mediaAvailable) return 'The media gallery is unavailable.'
  if (!summary?.count || !summary.types.includes('PHOTO')) {
    return 'No photograph is available for tagging.'
  }
}

function TagSignsButton({
  fragment,
  session,
}: Pick<Props, 'fragment' | 'session'>): JSX.Element {
  const media = useContext(MediaGalleryContext)
  const tooltipId = useId()
  const reason = tagSignsDisabledReason(
    session,
    Boolean(media),
    fragment.mediaSummary,
  )
  const url = `${createFragmentUrl(fragment.number)}/annotate`
  return reason ? (
    <OverlayTrigger
      placement="top"
      overlay={<Tooltip id={tooltipId}>{reason}</Tooltip>}
    >
      <ButtonGroup tabIndex={0} aria-label="Why Tag signs is unavailable">
        <Button variant="outline-primary" disabled title={reason}>
          Tag signs
        </Button>
      </ButtonGroup>
    </OverlayTrigger>
  ) : (
    <Link to={url} className="btn btn-outline-primary">
      Tag signs
    </Link>
  )
}

type Props = {
  fragment: Fragment
  fragmentService: FragmentService
  fragmentSearchService: FragmentSearchService
  dossiersService: DossiersService
  wordService: WordService
  findspotService: FindspotService
  afoRegisterService: AfoRegisterService
  folioName: string | null
  folioNumber: string | null
  tab: string | null
  activeLine: string
  session: Session
}

function createActiveFolio(
  name: string | null,
  number: string | null,
): Folio | null {
  return name && number
    ? new Folio({
        name,
        number,
      })
    : null
}

function FragmentView({
  fragment,
  fragmentService,
  fragmentSearchService,
  dossiersService,
  afoRegisterService,
  wordService,
  findspotService,
  folioName,
  folioNumber,
  tab,
  activeLine,
  session,
}: Props): JSX.Element {
  const activeFolio = createActiveFolio(folioName, folioNumber)
  const number = fragment.number
  return (
    <AppContent
      crumbs={[new SectionCrumb('Library'), new TextCrumb(number)]}
      breadcrumbsFullWidth={false}
      title={
        <FragmentPager
          fragmentNumber={number}
          fragmentService={fragmentService}
        />
      }
      actions={
        <ButtonGroup>
          <Download
            fragment={fragment}
            wordService={wordService}
            fragmentService={fragmentService}
          />
          <TagSignsButton fragment={fragment} session={session} />
          <SubmitCorrectionsButton id={`fragment ${number}`} />
        </ButtonGroup>
      }
      wide
    >
      <HeadTags
        title={`${fragment.number}: eBL fragment edition`}
        description={`Fragment ${fragment.number} in the electronic Babylonian Library (eBL) Library.
         ${fragment.introduction.text}`}
        canonicalUrl={createFragmentCanonicalUrl(fragment.number)}
      />
      <CuneiformFragment
        fragment={fragment}
        fragmentService={fragmentService}
        fragmentSearchService={fragmentSearchService}
        dossiersService={dossiersService}
        wordService={wordService}
        findspotService={findspotService}
        activeFolio={activeFolio}
        tab={tab}
        activeLine={activeLine}
        afoRegisterService={afoRegisterService}
      />
    </AppContent>
  )
}

const FragmentWithData = withData<
  Omit<Props, 'fragment'>,
  { number: string },
  Fragment
>(
  ({ data, ...props }) => <FragmentView fragment={data} {...props} />,
  (props) =>
    props.fragmentService
      .find(props.number)
      .then((fragment) => fragment.filterFolios(props.session)),
  {
    watch: (props) => [props.number],
  },
)
export default FragmentWithData
