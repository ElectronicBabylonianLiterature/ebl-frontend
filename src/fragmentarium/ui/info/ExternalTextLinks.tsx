import React, { Fragment } from 'react'
import ExternalLink from 'common/ui/ExternalLink'

function OraccLink({
  project,
  cdliNumber,
}: {
  project: string
  cdliNumber: string
}): JSX.Element {
  const baseUrl =
    project === 'ccp'
      ? 'https://ccp.yale.edu/'
      : `http://oracc.museum.upenn.edu/${project}/`
  return (
    <ExternalLink
      href={`${baseUrl}${encodeURIComponent(cdliNumber)}`}
      aria-label={`Oracc text ${project} ${cdliNumber}`}
    >
      {project.toUpperCase()}
    </ExternalLink>
  )
}
function SealLink({ sealTextNumber }: { sealTextNumber: string }): JSX.Element {
  const url = `https://seal.huji.ac.il/node/${encodeURIComponent(
    sealTextNumber,
  )}`
  return (
    <ExternalLink href={url} aria-label={`Seal text ${sealTextNumber}`}>
      {sealTextNumber}
    </ExternalLink>
  )
}

function ExternalLinkList<Item>({
  name,
  items,
  renderLink,
}: {
  name: string
  items: readonly Item[]
  renderLink: (item: Item) => JSX.Element
}): JSX.Element {
  return (
    <>
      {`${name} (`}
      {items.map((item, index) => (
        <Fragment key={index}>
          {index !== 0 && ', '}
          {renderLink(item)}
        </Fragment>
      ))}
      {')'}
    </>
  )
}

export function OraccLinks({
  projects,
  cdliNumber,
}: {
  projects: readonly string[]
  cdliNumber: string
}): JSX.Element {
  return (
    <ExternalLinkList
      name="Oracc"
      items={projects}
      renderLink={(project) => (
        <OraccLink project={project} cdliNumber={cdliNumber} />
      )}
    />
  )
}

export function SealLinks({
  sealTextNumbers,
}: {
  sealTextNumbers: readonly string[]
}): JSX.Element {
  return (
    <ExternalLinkList
      name="SEAL"
      items={sealTextNumbers}
      renderLink={(sealTextNumber) => (
        <SealLink sealTextNumber={sealTextNumber} />
      )}
    />
  )
}

const babmedBaseUrl = 'https://www.geschkult.fu-berlin.de/e/babmed/Corpora/'

function BabMedLink({
  path,
  label,
}: {
  path: string
  label: string
}): JSX.Element {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  return (
    <ExternalLink
      href={`${babmedBaseUrl}${encodedPath}/index.html`}
      aria-label={`BabMed text ${label}`}
    >
      {label}
    </ExternalLink>
  )
}

export function BabMedLinks({
  paths,
  museumNumber,
}: {
  paths: readonly string[]
  museumNumber: string
}): JSX.Element {
  const labelledPaths = paths.map((path, index) => ({
    path,
    label: paths.length > 1 ? `${museumNumber} [${index + 1}]` : museumNumber,
  }))
  return (
    <ExternalLinkList
      name="BabMed"
      items={labelledPaths}
      renderLink={({ path, label }) => <BabMedLink path={path} label={label} />}
    />
  )
}
