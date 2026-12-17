import type { ThumbnailSize } from 'fragmentarium/domain/media'

export type MediaBinaryRepresentation =
  | 'original'
  | 'display'
  | ThumbnailSize
  | { readonly divisor: number; readonly x: number; readonly y: number }

export interface MediaBinaryRequest {
  readonly fragmentNumber: string
  readonly mediaId: string
  readonly revision?: string
  readonly representation: MediaBinaryRepresentation
}

export default interface MediaBinaryLoader {
  fetch(request: MediaBinaryRequest, signal?: AbortSignal): Promise<Blob>
}
