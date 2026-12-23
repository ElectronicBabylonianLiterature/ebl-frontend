import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Col, Row } from 'react-bootstrap'
import { saveAs } from 'file-saver'
import type { MediaGalleryServices } from 'fragmentarium/application/MediaGalleryContext'
import type FragmentService from 'fragmentarium/application/FragmentService'
import type { SignResults } from 'signs/application/associateSigns'
import type SignService from 'signs/application/SignService'
import type {
  AnnotationSet,
  RawAnnotation,
} from 'fragmentarium/domain/annotation'
import { ApiError } from 'http/ApiClient'
import { accessDenied } from 'http/mediaErrors'
import type { AnnotationPhoto } from 'fragmentarium/ui/image-annotation/annotationPhoto'
import { useAnnotationStage } from 'fragmentarium/ui/image-annotation/useAnnotationStage'
import AnnotationPreview from 'fragmentarium/ui/image-annotation/AnnotationPreview'
import FragmentAnnotation from 'fragmentarium/ui/image-annotation/annotation-tool/FragmentAnnotation'
import { createAnnotationTokens } from 'fragmentarium/ui/image-annotation/annotation-tool/mapTokensToAnnotationTokens'

interface Props {
  photo: AnnotationPhoto
  media: MediaGalleryServices
  fragmentService: FragmentService
  signService: SignService
  restored?: Draft
  remember: (draft?: Draft) => void
  setBusy: (busy: boolean) => void
  reload: () => void
}

export type Draft = AnnotationSet & { selection: RawAnnotation }

function sameVersion(draft: Draft, current: AnnotationSet): boolean {
  const samePhoto =
    draft.fragmentNumber === current.fragmentNumber &&
    draft.mediaId === current.mediaId &&
    draft.revision === current.revision
  return (
    samePhoto &&
    draft.annotationRevision === current.annotationRevision &&
    draft.textRevision === current.textRevision
  )
}

export default function AnnotationWorkspace(props: Props): JSX.Element {
  const [blocked, setBlocked] = useState<Error>()
  const { remember: retain } = props
  const draft = useRef<Draft>()
  const remember = useCallback(
    (value?: Draft) => {
      draft.current = value
      retain(value)
    },
    [retain],
  )
  const invalidate = useCallback(
    (error: Error): void => {
      if (accessDenied(error)) remember()
      setBlocked(error)
    },
    [remember],
  )
  if (!blocked)
    return <Session {...props} remember={remember} invalidate={invalidate} />
  const changed = blocked instanceof ApiError && blocked.status === 409
  return (
    <div role="alert">
      <p>
        {changed
          ? 'Photograph or annotations changed.'
          : 'Photograph access could not be verified.'}{' '}
        {blocked.message} Reload to check access and review the current version.
      </p>
      {changed && draft.current && (
        <>
          <p>
            Your unsaved work is separate from the current version. Download it
            before reloading.
          </p>
          <Button
            onClick={() =>
              saveAs(
                new Blob([JSON.stringify(draft.current)], {
                  type: 'application/json',
                }),
                'annotation-draft.json',
              )
            }
          >
            Download draft
          </Button>{' '}
        </>
      )}
      <Button onClick={props.reload}>Reload photographs</Button>
    </div>
  )
}

function Session({
  photo,
  media,
  fragmentService,
  signService,
  remember,
  restored,
  setBusy,
  invalidate,
}: Props & {
  invalidate: (error: Error) => void
}): JSX.Element {
  const { binding } = photo
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  const [pan, setPan] = useState(false)
  const [ready, setReady] = useState(false)
  const [results] = useState<SignResults>(() => new Map())
  const [nativeSize, setNativeSize] = useState<{
    width: number
    height: number
  }>(photo.tiles ?? photo.original)
  const [detailBlocked, setDetailBlocked] = useState(false)
  const invalidateBinding = useCallback(
    (error: Error): void => {
      if (error instanceof ApiError && error.status === 404) remember()
      invalidate(error)
    },
    [invalidate, remember],
  )
  const annotations = useAnnotationStage(
    'annotations',
    useCallback(
      (signal: AbortSignal) => fragmentService.findAnnotations(binding, signal),
      [fragmentService, binding],
    ),
    invalidateBinding,
  )
  const fragment = useAnnotationStage(
    'fragment',
    useCallback(
      (signal: AbortSignal) =>
        fragmentService.fetchFreshFragment(binding.fragmentNumber, signal),
      [fragmentService, binding],
    ),
    invalidateBinding,
  )
  const text = fragment.data?.text
  const mismatch = Boolean(
    fragment.data &&
    annotations.data &&
    (fragment.data.number !== binding.fragmentNumber ||
      !fragment.data.textRevision ||
      fragment.data.textRevision !== annotations.data.textRevision),
  )
  const current = fragment.data && !mismatch ? annotations.data : undefined
  const conflict = Boolean(
    restored && current && !sameVersion(restored, current),
  )
  const editable = ready && !conflict ? current : undefined
  useEffect(() => {
    if (conflict) {
      remember(restored)
      invalidate(
        new ApiError('Cannot restore edits onto a different version.', {}, 409),
      )
    } else if (mismatch)
      invalidate(
        new ApiError(
          'The fragment text changed. Check readings before saving.',
          {},
          409,
        ),
      )
  }, [conflict, restored, remember, mismatch, invalidate])
  const signs = useAnnotationStage(
    'signs',
    useCallback(
      async (signal: AbortSignal) => {
        if (!text) return
        return signService.associateSigns(
          createAnnotationTokens(text),
          signal,
          results,
        )
      },
      [signService, text, results],
    ),
    invalidate,
  )

  return (
    <Row>
      <Col md={6}>
        {fragment.status}
        {annotations.status}
        {text && signs.status}
        {editable && signs.data && target && (
          <FragmentAnnotation
            size={nativeSize}
            initial={editable}
            restored={restored}
            tokens={signs.data}
            target={target}
            fragmentService={fragmentService}
            detailBlocked={detailBlocked}
            pan={pan}
            remember={remember}
            setBusy={setBusy}
            invalidate={invalidateBinding}
          />
        )}
      </Col>
      <Col md={6} className="annotation-tool">
        <AnnotationPreview
          photo={photo}
          setNativeSize={setNativeSize}
          binaryLoader={media.binaryLoader}
          invalidate={invalidate}
          setTarget={setTarget}
          pan={pan}
          togglePan={() => setPan(!pan)}
          setReady={setReady}
          setDetailBlocked={setDetailBlocked}
        />
      </Col>
    </Row>
  )
}
