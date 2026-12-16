import React, { useRef } from 'react'
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch'
import ImageButtonGroup, {
  getImageActions,
  useImageActions,
} from 'fragmentarium/ui/images/ImageButtonGroup'
import 'fragmentarium/ui/images/Photo.css'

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
}): JSX.Element {
  const { handleDownload, handleOpenInNewTab, imageUrl } = useImageActions(
    image,
    fileName,
  )
  const surface = useRef<HTMLDivElement>(null)
  return (
    <TransformWrapper
      panning={{ activationKeys: [] }}
      initialScale={1}
      minScale={0.5}
      maxScale={nativeWidth ? 512 : 8}
      onTransformed={(_, { scale }) => {
        if (scale > 1) onZoomIn?.()
      }}
    >
      {({ zoomIn, zoomOut, resetTransform, centerView, instance }) => (
        <div className="photo-container">
          <ImageButtonGroup
            openLabel={openLabel}
            actualSize={
              nativeWidth
                ? () => {
                    const width = surface.current?.getBoundingClientRect().width
                    if (width)
                      centerView(
                        Math.min(
                          512,
                          Math.max(
                            1,
                            (nativeWidth * instance.transformState.scale) /
                              width,
                          ),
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
          <TransformComponent>
            <div className="image-wrapper">
              <div ref={surface} className="photo-surface">
                <img
                  src={imageUrl}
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
