import React from 'react'
import 'fragmentarium/ui/images/ImageButtonGroup.css'
import { Button, ButtonGroup, OverlayTrigger, Tooltip } from 'react-bootstrap'
import { useCallback } from 'react'
import useObjectUrl from 'common/hooks/useObjectUrl'

export const getImageActions = ({
  zoomIn,
  zoomOut,
  resetTransform,
  handleDownload,
  handleOpenInNewTab,
}: {
  zoomIn: () => void
  zoomOut: () => void
  resetTransform: () => void
  handleDownload: () => void
  handleOpenInNewTab: () => void
}): ImageActions => ({
  onZoomIn: () => zoomIn(),
  onZoomOut: () => zoomOut(),
  onReset: () => resetTransform(),
  onDownload: handleDownload,
  onOpenInNewTab: handleOpenInNewTab,
})

export const useImageActions = (
  image: Blob,
  fileName: string,
): {
  handleDownload: () => void
  handleOpenInNewTab: () => void
  imageUrl: string | undefined
} => {
  const imageUrl = useObjectUrl(image)

  const handleDownload = useCallback(() => {
    const link = document.createElement('a')
    const extension = image.type.split('/')[1]
    link.download = `eBL-${fileName}.${extension}`
    if (imageUrl) {
      link.href = imageUrl
      link.click()
    }
  }, [imageUrl, image.type, fileName])

  const handleOpenInNewTab = useCallback(() => {
    const photoUrl = URL.createObjectURL(image)
    window.open(photoUrl, '_blank')
    setTimeout(() => URL.revokeObjectURL(photoUrl), 60000)
  }, [image])

  return {
    handleDownload,
    handleOpenInNewTab,
    imageUrl,
  }
}

interface ButtonWithTooltipProps {
  onClick: () => void
  iconClass: string
  label: string
  tooltipId: string
}

const ButtonWithTooltip: React.FC<ButtonWithTooltipProps> = ({
  onClick,
  iconClass,
  label,
  tooltipId,
}): JSX.Element => (
  <OverlayTrigger
    placement="top"
    overlay={<Tooltip id={tooltipId}>{label}</Tooltip>}
  >
    <Button variant="light" onClick={onClick} aria-label={label}>
      <i className={iconClass} aria-hidden="true" />
    </Button>
  </OverlayTrigger>
)

interface ImageActions {
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
  onDownload: () => void
  onOpenInNewTab: () => void
}

const ImageButtonGroup: React.FC<{
  imageActions: ImageActions
  openLabel?: string
  actualSize?: () => void
  annotation?: { pan: boolean; togglePan: () => void }
}> = ({
  imageActions,
  actualSize,
  annotation,
  openLabel = 'Open in New Tab',
}): JSX.Element => {
  const { onZoomIn, onZoomOut, onReset, onDownload, onOpenInNewTab } =
    imageActions
  if (annotation)
    return (
      <ButtonGroup aria-label="Photograph controls" className="mb-2">
        <Button variant="outline-dark" onClick={onZoomIn}>
          Zoom In +
        </Button>
        <Button variant="outline-dark" onClick={onZoomOut}>
          Zoom Out −
        </Button>
        {actualSize && (
          <Button
            variant="outline-dark"
            onClick={actualSize}
            aria-label="Zoom to actual pixels"
          >
            1:1
          </Button>
        )}
        <Button variant="outline-dark" onClick={onReset}>
          Reset
        </Button>
        <Button
          variant="outline-dark"
          active={annotation.pan}
          aria-pressed={annotation.pan}
          onClick={annotation.togglePan}
        >
          Pan
        </Button>
      </ButtonGroup>
    )
  return (
    <ButtonGroup className="photo-controls">
      <ButtonWithTooltip
        onClick={onZoomIn}
        iconClass="fas fa-magnifying-glass-plus"
        label="Zoom In"
        tooltipId="zoom-in-tooltip"
      />
      <ButtonWithTooltip
        onClick={onZoomOut}
        iconClass="fas fa-magnifying-glass-minus"
        label="Zoom Out"
        tooltipId="zoom-out-tooltip"
      />
      {actualSize && (
        <Button
          variant="light"
          onClick={actualSize}
          aria-label="Zoom to actual pixels"
          title="Zoom to actual pixels"
        >
          1:1
        </Button>
      )}
      <ButtonWithTooltip
        onClick={onReset}
        iconClass="fas fa-rotate"
        label="Reset"
        tooltipId="reset-tooltip"
      />
      <ButtonWithTooltip
        onClick={onDownload}
        iconClass="fas fa-file-download"
        label="Download"
        tooltipId="download-tooltip"
      />
      <ButtonWithTooltip
        onClick={onOpenInNewTab}
        iconClass="fas fa-arrow-up-right-from-square"
        label={openLabel}
        tooltipId="open-new-tab-tooltip"
      />
    </ButtonGroup>
  )
}

export default ImageButtonGroup
