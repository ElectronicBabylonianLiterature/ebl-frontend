import useObjectUrl from 'common/hooks/useObjectUrl'
import React from 'react'
import { Image } from 'react-bootstrap'
import ExternalLink from 'common/ui/ExternalLink'
import { createFragmentUrl } from 'fragmentarium/ui/FragmentLink'

export default function SummaryThumbnail({
  fragmentNumber,
  image: imageBlob,
  linked = true,
}: {
  fragmentNumber: string
  image: Blob | null
  linked?: boolean
}): JSX.Element {
  const objectUrl = useObjectUrl(imageBlob)
  const [failedUrl, setFailedUrl] = React.useState<string>()
  if (!objectUrl || objectUrl === failedUrl) {
    return <></>
  }

  const image = (
    <Image
      src={objectUrl}
      alt={`Preview of ${fragmentNumber}`}
      fluid
      loading="lazy"
      decoding="async"
      onError={() => setFailedUrl(objectUrl)}
    />
  )

  return linked ? (
    <ExternalLink href={createFragmentUrl(fragmentNumber)}>
      {image}
    </ExternalLink>
  ) : (
    image
  )
}
