import SignService from 'signs/application/SignService'
import React, { useState } from 'react'
import { MediaScopeContext } from 'auth/MediaScopeContext'
import { SignImageAccess } from 'signs/ui/display/signImageAccess'
import withData, { WithoutData } from 'http/withData'
import { Col, Row } from 'react-bootstrap'

import _ from 'lodash'
import PagedSignImages from 'signs/ui/display/PagedSignImages'
import {
  CroppedAnnotation,
  SignImagePage,
} from 'signs/domain/CroppedAnnotation'
import 'signs/ui/display/SignImages.css'
import PeriodAccordion from 'signs/ui/display/PeriodAccordion'
import { sortScriptsByPeriod } from 'signs/ui/display/signImageGrouping'

type Props = {
  signName: string
  data: SignImagePage
  signService: SignService
}

export default function SignImages(props: WithoutData<Props>): JSX.Element {
  const scope = React.useContext(MediaScopeContext)
  return (
    <ScopedImages key={JSON.stringify([props.signName, scope])} {...props} />
  )
}

function ScopedImages(props: WithoutData<Props>): JSX.Element {
  const [denied, setDenied] = useState(false)
  const deny = React.useCallback(() => setDenied(true), [])
  return denied ? (
    <div role="alert">
      Sign image access changed.{' '}
      <button onClick={() => setDenied(false)}>Retry sign images</button>
    </div>
  ) : (
    <SignImageAccess.Provider value={deny}>
      <LoadedImages {...props} />
    </SignImageAccess.Provider>
  )
}

const LoadedImages = withData<
  WithoutData<Props>,
  { signName: string; signService: SignService },
  SignImagePage
>(
  ({ data, signService, signName }) => (
    <PagedSignImages first={data} key={signName} label="Load more sign images">
      {(items) =>
        items.length ? (
          <SignImagePagination
            croppedAnnotations={items}
            signService={signService}
            signName={signName}
          />
        ) : (
          <p className="SignPage__note">No sign images available yet.</p>
        )
      }
    </PagedSignImages>
  ),
  (props, signal) =>
    props.signService.getCentroidImages(props.signName, signal),
  {
    watch: ({ signName, signService }) => [signName, signService],
    retry: true,
  },
)

function SignImagePagination({
  croppedAnnotations,
  signService,
  signName,
}: {
  croppedAnnotations: CroppedAnnotation[]
  signService: SignService
  signName: string
}): JSX.Element {
  const scriptsSorted = React.useMemo(
    () =>
      sortScriptsByPeriod(
        _.groupBy(croppedAnnotations, (annotation) => annotation.script),
      ),
    [croppedAnnotations],
  )

  const [activePeriod, setActivePeriod] = useState<string | null>(null)

  return (
    <div className="sign-images">
      <Row>
        <Col>
          {scriptsSorted.map((elem) => {
            const [scriptAbbr, croppedAnnotationsForScript] = elem

            return (
              <PeriodAccordion
                key={scriptAbbr || 'unclassified'}
                eventKey={scriptAbbr || 'unclassified'}
                activePeriod={activePeriod}
                setActivePeriod={setActivePeriod}
                scriptAbbr={scriptAbbr}
                croppedAnnotations={croppedAnnotationsForScript}
                signService={signService}
                signName={signName}
              />
            )
          })}
          <div className={'border-top'} />
        </Col>
      </Row>
    </div>
  )
}
