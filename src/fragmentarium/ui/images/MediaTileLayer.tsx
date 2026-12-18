import React, { useEffect, useRef, useState } from 'react'
import { useTransformContext } from 'react-zoom-pan-pinch'
import useObjectUrl from 'common/hooks/useObjectUrl'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import type { MediaTileSet } from 'fragmentarium/domain/media'

interface Props {
  tiles: MediaTileSet
  previewWidth: number
  fragmentNumber: string
  mediaId: string
  binaryLoader: MediaBinaryLoader
  onError: (error?: Error) => void
  onLimit?: (limited: boolean) => void
  onPending?: (pending: boolean) => void
}

interface Tile {
  x: number
  y: number
  divisor: number
  style: React.CSSProperties
}

type Bounds = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

export function visibleTiles(
  tiles: MediaTileSet,
  previewWidth: number,
  image: Bounds,
  viewport: Bounds,
  density: number,
  onLimit?: (limited: boolean) => void,
): Tile[] {
  const { width, height, tileSize, maxDivisor } = tiles
  if (!image.width || !image.height || image.width * density <= previewWidth) {
    onLimit?.(false)
    return []
  }
  let divisor = 1
  while (divisor < maxDivisor && image.width * density * divisor * 2 <= width)
    divisor *= 2
  const columns =
    Math.ceil((viewport.width * width) / (image.width * tileSize * divisor)) + 1
  const rows =
    Math.ceil(
      (viewport.height * height) / (image.height * tileSize * divisor),
    ) + 1
  onLimit?.(columns * rows > 96)
  if (columns * rows > 96) return []
  const step = tileSize * divisor
  const left = ((viewport.left - image.left) / image.width) * width
  const top = ((viewport.top - image.top) / image.height) * height
  const right = Math.min(width, left + (viewport.width / image.width) * width)
  const bottom = Math.min(
    height,
    top + (viewport.height / image.height) * height,
  )
  const result: Tile[] = []
  for (let y = Math.max(0, Math.floor(top / step)); y * step < bottom; y++) {
    for (let x = Math.max(0, Math.floor(left / step)); x * step < right; x++) {
      result.push({
        x,
        y,
        divisor,
        style: {
          left: x * step,
          top: y * step,
          width: Math.min(step, width - x * step),
          height: Math.min(step, height - y * step),
        },
      })
    }
  }
  return result
}

function tileKey(tile: Tile): string {
  return `${tile.divisor}-${tile.x}-${tile.y}`
}

function DetailTile({
  onDecoded,
  tile,
  source,
}: {
  tile: Tile
  source: Props
  onDecoded: () => void
}): JSX.Element | null {
  const { binaryLoader, fragmentNumber, mediaId, onError } = source
  const { revision } = source.tiles
  const { divisor, x, y } = tile
  const width = Math.ceil(Number(tile.style.width) / divisor)
  const height = Math.ceil(Number(tile.style.height) / divisor)
  const [decoded, setDecoded] = useState(false)
  const [blob, setBlob] = useState<Blob>()
  const url = useObjectUrl(blob)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    binaryLoader
      .fetch(
        {
          fragmentNumber,
          mediaId,
          representation: { divisor, x, y },
          revision,
        },
        signal,
      )
      .then(
        (data) => {
          if (!signal.aborted) setBlob(data)
        },
        (error: Error) => {
          if (!signal.aborted) onError(error)
        },
      )
    return () => controller.abort()
  }, [binaryLoader, fragmentNumber, mediaId, divisor, x, y, revision, onError])
  return url ? (
    <img
      src={url}
      alt=""
      draggable={false}
      loading="eager"
      width={width}
      height={height}
      style={{ ...tile.style, visibility: decoded ? 'visible' : 'hidden' }}
      onLoad={({ currentTarget }) => {
        if (
          currentTarget.naturalWidth === width &&
          currentTarget.naturalHeight === height
        ) {
          setDecoded(true)
          onDecoded()
        } else onError(new Error('Unexpected image tile dimensions.'))
      }}
      onError={() => onError()}
    />
  ) : null
}

export default function MediaTileLayer(props: Props): JSX.Element {
  const context = useTransformContext()
  const layer = useRef<HTMLDivElement>(null)
  const [ratio, setRatio] = useState({ x: 1, y: 1 })
  const [visible, setVisible] = useState<Tile[]>([])
  const { tiles, previewWidth, onLimit, onPending } = props
  const decoded = useRef(new Set<string>())
  const required = useRef<Set<string> | null>(null)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const update = (): void => {
      clearTimeout(timer)
      // Block precision edits during the debounce too. An old tile finishing
      // while panning cannot mark the new viewport ready.
      required.current = null
      if (onPending) {
        const width = layer.current?.getBoundingClientRect().width ?? 0
        onPending(width * (window.devicePixelRatio || 1) > previewWidth)
      }
      timer = setTimeout(() => {
        const image = layer.current?.getBoundingClientRect()
        const viewport = context.wrapperComponent?.getBoundingClientRect()
        if (image && viewport) {
          const { scale } = context.transformState
          setRatio({
            x: image.width / scale / tiles.width,
            y: image.height / scale / tiles.height,
          })
          const next = visibleTiles(
            tiles,
            previewWidth,
            image,
            viewport,
            window.devicePixelRatio || 1,
            onLimit,
          )
          const keys = new Set(next.map(tileKey))
          for (const key of decoded.current) {
            if (!keys.has(key)) decoded.current.delete(key)
          }
          required.current = keys
          onPending?.(keys.size !== decoded.current.size)
          setVisible(next)
        }
      }, 80)
    }
    const unsubscribe = context.onChange(update)
    const resize = new ResizeObserver(update)
    for (const element of [layer.current, context.wrapperComponent]) {
      if (element) resize.observe(element)
    }
    update()
    return () => {
      clearTimeout(timer)
      unsubscribe()
      resize.disconnect()
    }
  }, [context, tiles, previewWidth, onLimit, onPending])
  return (
    <div ref={layer} className="MediaTileLayer" aria-hidden="true">
      <div
        data-testid="native-tile-surface"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: tiles.width,
          height: tiles.height,
          transformOrigin: '0 0',
          transform: `scale(${ratio.x}, ${ratio.y})`,
        }}
      >
        {visible.map((tile) => (
          <DetailTile
            key={tileKey(tile)}
            onDecoded={() => {
              const key = tileKey(tile)
              const keys = required.current
              if (!keys || keys.has(key)) decoded.current.add(key)
              if (keys && keys.size === decoded.current.size) onPending?.(false)
            }}
            source={props}
            tile={tile}
          />
        ))}
      </div>
    </div>
  )
}
