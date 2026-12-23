import React, { useLayoutEffect, useRef } from 'react'
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch'
import ImageButtonGroup, {
  getImageActions,
  useImageActions,
} from 'fragmentarium/ui/images/ImageButtonGroup'
import 'fragmentarium/ui/images/Photo.css'

function usePhotoSurface(pan: boolean | undefined, onZoomIn?: () => void) {
  const drawing = pan === false
  const surface = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = surface.current
    if (!drawing || !element) return
    const preventPan = (event: TouchEvent): void => {
      if (event.touches.length === 1) event.stopPropagation()
    }
    element.addEventListener('touchstart', preventPan)
    return () => element.removeEventListener('touchstart', preventPan)
  }, [drawing])
  function updateZoom(scale: number) {
    if (pan !== undefined)
      surface.current?.style.setProperty(
        '--annotation-scale',
        String(1 / scale),
      )
    if (scale > 1) onZoomIn?.()
  }
  return { surface, drawing, updateZoom }
}

function nativeScale(
  nativeWidth: number,
  scale: number,
  width: number,
): number {
  return Math.min(512, Math.max(1, (nativeWidth * scale) / width))
}

export default function RasterImageViewer({
  image,
  fileName,
  description,
  onDownload,
  onZoomIn,
  onImageError,
  openLabel,
  detailLayer,
  nativeWidth,
  annotation,
}: {
  image: Blob
  fileName: string
  description: string
  onDownload?: () => void
  onZoomIn?: () => void
  onImageError?: () => void
  openLabel?: string
  detailLayer?: React.ReactNode
  nativeWidth?: number
  annotation?: {
    width: number
    height: number
    onLoad: (image: HTMLImageElement) => void
    pan: boolean
    togglePan: () => void
  }
}): JSX.Element {
  const { handleDownload, handleOpenInNewTab, imageUrl } = useImageActions(
    image,
    fileName,
  )
  const { surface, drawing, updateZoom } = usePhotoSurface(
    annotation?.pan,
    onZoomIn,
  )
  return (
    <TransformWrapper
      panning={{
        activationKeys: drawing ? ['Shift'] : [],
      }}
      doubleClick={{ disabled: Boolean(annotation) }}
      initialScale={1}
      minScale={0.5}
      maxScale={nativeWidth ? 512 : 8}
      onTransformed={(_, { scale }) => updateZoom(scale)}
    >
      {({ zoomIn, zoomOut, resetTransform, centerView, instance }) => (
        <div className="photo-container">
          <ImageButtonGroup
            annotation={annotation}
            openLabel={openLabel}
            actualSize={
              nativeWidth
                ? () => {
                    onZoomIn?.()
                    const width = surface.current?.getBoundingClientRect().width
                    if (width)
                      centerView(
                        nativeScale(
                          nativeWidth,
                          instance.transformState.scale,
                          width,
                        ),
                        0,
                      )
                  }
                : undefined
            }
            imageActions={getImageActions({
              zoomIn,
              zoomOut,
              resetTransform,
              handleDownload: onDownload ?? handleDownload,
              handleOpenInNewTab,
            })}
          />
          <TransformComponent
            contentProps={{
              role: 'group',
              'aria-label': 'Zoomable photograph',
            }}
          >
            <div className="image-wrapper">
              <div
                ref={surface}
                className="photo-surface"
                role={annotation ? 'group' : undefined}
                aria-label={
                  annotation ? 'Photograph and sign boxes' : undefined
                }
              >
                <img
                  src={imageUrl}
                  width={annotation?.width}
                  height={annotation?.height}
                  loading="eager"
                  {...(annotation ? { fetchpriority: 'high' } : {})}
                  draggable={false}
                  onLoad={(event) => annotation?.onLoad(event.currentTarget)}
                  alt={description}
                  onError={onImageError}
                  onClick={(event) => event.preventDefault()}
                />
                {detailLayer}
              </div>
            </div>
          </TransformComponent>
        </div>
      )}
    </TransformWrapper>
  )
}
