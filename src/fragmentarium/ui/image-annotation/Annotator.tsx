import React, { useCallback, useContext, useMemo, useState } from 'react'
import { Button } from 'react-bootstrap'
import {
  MediaGalleryContext,
  MediaGalleryServices,
} from 'fragmentarium/application/MediaGalleryContext'
import FragmentService from 'fragmentarium/application/FragmentService'
import SignService from 'signs/application/SignService'
import { annotationPhoto } from 'fragmentarium/ui/image-annotation/annotationPhoto'
import { useAnnotationStage } from 'fragmentarium/ui/image-annotation/useAnnotationStage'
import AnnotationNavigation from 'fragmentarium/ui/image-annotation/AnnotationNavigation'
import AnnotationWorkspace from 'fragmentarium/ui/image-annotation/AnnotationWorkspace'

interface Props {
  number: string
  fragmentService: FragmentService
  signService: SignService
}

export default function Annotator(props: Props): JSX.Element {
  const media = useContext(MediaGalleryContext)
  if (!media) return <p role="alert">Media access is required to tag signs.</p>
  return (
    <PhotoSelection
      key={JSON.stringify([props.number, media.sessionKey])}
      {...props}
      media={media}
    />
  )
}

function PhotoSelection({
  media,
  number,
  fragmentService,
  signService,
}: Props & { media: MediaGalleryServices }): JSX.Element {
  const [selected, select] = useState('')
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const list = useAnnotationStage(
    'photographs',
    useCallback(
      async (signal: AbortSignal) => {
        const items = await media.repository.findByFragment(number, signal)
        return items.filter((item) => item.type === 'PHOTO')
      },
      [media, number],
    ),
  )
  const photos = list.data
  const item =
    photos?.length === 1 && !selected
      ? photos[0]
      : photos?.find((photo) => photo.id === selected)
  const photo = useMemo(
    () => item && annotationPhoto(number, item),
    [item, number],
  )
  const discard = () =>
    !busy &&
    (!dirty || window.confirm('Discard unsaved work on this photograph?'))
  const reload = (): void => {
    if (!discard()) return
    setDirty(false)
    select(item?.id ?? selected)
    list.refresh()
  }

  if (!photos) return <>{list.status}</>
  if (!photos.length)
    return (
      <p role="alert">
        No readable photographs are available.{' '}
        <Button onClick={reload}>Retry photographs</Button>
      </p>
    )
  return (
    <>
      {(dirty || busy) && <AnnotationNavigation />}
      {photos.length > 1 || !item ? (
        <label className="mw-100">
          Photograph{' '}
          <select
            className="mw-100"
            value={item?.id ?? ''}
            disabled={busy}
            onChange={(event) => {
              if (discard()) {
                setDirty(false)
                select(event.target.value)
              }
            }}
          >
            <option value="" disabled>
              Choose a photograph
            </option>
            {photos.map(({ id, caption, isPrimary }) => (
              <option key={id} value={id}>
                {caption ?? 'Photograph'} {id}
                {isPrimary ? ' (primary)' : ''}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>
          Photograph {item.caption} {item.id}
        </p>
      )}
      {item && !photo && (
        <p role="alert">
          This photograph needs a verified original, a bounded preview and, for
          large images, published tiles. Ask a media editor to reprocess it.{' '}
          <Button onClick={reload}>Retry photographs</Button>
        </p>
      )}
      {photo && (
        <AnnotationWorkspace
          key={JSON.stringify(photo.binding)}
          photo={photo}
          media={media}
          fragmentService={fragmentService}
          signService={signService}
          setDirty={setDirty}
          setBusy={setBusy}
          reload={reload}
        />
      )}
    </>
  )
}
