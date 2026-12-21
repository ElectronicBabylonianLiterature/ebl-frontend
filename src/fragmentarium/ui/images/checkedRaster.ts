import { isRasterMediaMimeType } from 'fragmentarium/domain/media'

export default function checkedRaster(blob: Blob): Blob {
  if (!isRasterMediaMimeType(blob.type) || !blob.size) {
    throw new Error('This image cannot be displayed safely.')
  }
  return blob
}
