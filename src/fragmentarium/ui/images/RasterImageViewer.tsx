import React from 'react'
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
}: {
  image: Blob
  fileName: string
  description: string
  onDownload?: () => void
  onZoomIn?: () => void
  onImageError?: () => void
  openLabel?: string
}): JSX.Element {
  const { handleDownload, handleOpenInNewTab, imageUrl } = useImageActions(
    image,
    fileName,
  )
  return (
    <TransformWrapper
      panning={{ activationKeys: [] }}
      initialScale={1}
      minScale={0.5}
      maxScale={8}
      onTransformed={(_, { scale }) => {
        if (scale > 1) onZoomIn?.()
      }}
    >
      {({ zoomIn, zoomOut, resetTransform }) => (
        <div className="photo-container">
          <ImageButtonGroup
            openLabel={openLabel}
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
              <img
                src={imageUrl}
                alt={description}
                onError={onImageError}
                onClick={(event) => event.preventDefault()}
              />
            </div>
          </TransformComponent>
        </div>
      )}
    </TransformWrapper>
  )
}
