import React from 'react'
import { Fragment } from 'fragmentarium/domain/fragment'
import 'fragmentarium/ui/info/ExternalResources.sass'
import {
  BdtnsLink,
  RstiLink,
  CdliLink,
  ChicagoIsacLink,
  ArchibabLink,
  UrOnlineLink,
  HilprechtJenaLink,
  HilprechtHeidelbergLink,
  AchemenetLink,
  NabuccoLink,
  DigitaleKeilschriftBibliothekLink,
  MetropolitanLink,
  pierpontMorganLink,
  LouvreLink,
  ontarioLink,
  kelseyLink,
  harvardHamLink,
  etcsriLink,
  sketchfabLink,
  mdzLink,
  deutschesMuseumLink,
  smaekLink,
  arkLink,
  dublinTcdLink,
  cambridgeMaaLink,
  ashmoleanLink,
  alalahHpmLink,
  australianinstituteofarchaeologyLink,
  PhiladelphiaLink,
  BmIdLink,
  YalePeabodyLink,
  spurlockLink,
} from 'fragmentarium/ui/info/ExternalNumberLink'
import {
  BabMedLinks,
  OraccLinks,
  SealLinks,
} from 'fragmentarium/ui/info/ExternalTextLinks'
import _ from 'lodash'

type ExternalLinkComponent = ({ number }: { number: string }) => JSX.Element

type ExternalLinkTypes = {
  number: string
  LinkComponent: ExternalLinkComponent
}

const ExternalLink = ({ number, LinkComponent }: ExternalLinkTypes) => (
  <LinkComponent number={number} />
)
export default function ExternalResources({
  fragment,
}: {
  readonly fragment: Fragment
}): JSX.Element {
  const externalNumbers: ReadonlyArray<[string, ExternalLinkComponent]> = [
    [fragment.getExternalNumber('bmIdNumber'), BmIdLink],
    [fragment.getExternalNumber('cdliNumber'), CdliLink],
    [fragment.getExternalNumber('bdtnsNumber'), BdtnsLink],
    [fragment.getExternalNumber('rstiNumber'), RstiLink],
    [fragment.getExternalNumber('chicagoIsacNumber'), ChicagoIsacLink],
    [fragment.getExternalNumber('archibabNumber'), ArchibabLink],
    [fragment.getExternalNumber('urOnlineNumber'), UrOnlineLink],
    [fragment.getExternalNumber('hilprechtJenaNumber'), HilprechtJenaLink],
    [
      fragment.getExternalNumber('hilprechtHeidelbergNumber'),
      HilprechtHeidelbergLink,
    ],
    [fragment.getExternalNumber('achemenetNumber'), AchemenetLink],
    [fragment.getExternalNumber('nabuccoNumber'), NabuccoLink],
    [
      fragment.getExternalNumber('digitaleKeilschriftBibliothekNumber'),
      DigitaleKeilschriftBibliothekLink,
    ],
    [fragment.getExternalNumber('metropolitanNumber'), MetropolitanLink],
    [fragment.getExternalNumber('pierpontMorganNumber'), pierpontMorganLink],
    [fragment.getExternalNumber('louvreNumber'), LouvreLink],
    [fragment.getExternalNumber('ontarioNumber'), ontarioLink],
    [fragment.getExternalNumber('kelseyNumber'), kelseyLink],
    [fragment.getExternalNumber('harvardHamNumber'), harvardHamLink],
    [fragment.getExternalNumber('etcsriNumber'), etcsriLink],
    [fragment.getExternalNumber('sketchfabNumber'), sketchfabLink],
    [fragment.getExternalNumber('mdzNumber'), mdzLink],
    [fragment.getExternalNumber('deutschesMuseumNumber'), deutschesMuseumLink],
    [fragment.getExternalNumber('smaekNumber'), smaekLink],
    [fragment.getExternalNumber('arkNumber'), arkLink],
    [fragment.getExternalNumber('dublinTcdNumber'), dublinTcdLink],
    [fragment.getExternalNumber('cambridgeMaaNumber'), cambridgeMaaLink],
    [fragment.getExternalNumber('ashmoleanNumber'), ashmoleanLink],
    [fragment.getExternalNumber('alalahHpmNumber'), alalahHpmLink],
    [
      fragment.getExternalNumber('australianinstituteofarchaeologyNumber'),
      australianinstituteofarchaeologyLink,
    ],
    [fragment.getExternalNumber('philadelphiaNumber'), PhiladelphiaLink],
    [fragment.getExternalNumber('yalePeabodyNumber'), YalePeabodyLink],
    [fragment.getExternalNumber('spurlockNumber'), spurlockLink],
  ]

  return (
    <ul className="ExternalResources__items">
      {externalNumbers
        .filter(([number]) => !_.isEmpty(number))
        .map(([number, LinkComponent], index) => (
          <li key={index}>
            <ExternalLink number={number} LinkComponent={LinkComponent} />
          </li>
        ))}
      {!_.isEmpty(fragment.oraccNumbers) && (
        <li>
          <OraccLinks
            projects={fragment.oraccNumbers}
            cdliNumber={fragment.getExternalNumber('cdliNumber')}
          />
        </li>
      )}
      {!_.isEmpty(fragment.sealNumbers) && (
        <li>
          <SealLinks sealTextNumbers={fragment.sealNumbers} />
        </li>
      )}
      {!_.isEmpty(fragment.babmedNumbers) && (
        <li>
          <BabMedLinks
            paths={fragment.babmedNumbers}
            museumNumber={fragment.number}
          />
        </li>
      )}
    </ul>
  )
}
