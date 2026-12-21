import React, { useEffect, useRef, useState } from 'react'
import { useTransformContext } from 'react-zoom-pan-pinch'
import useObjectUrl from 'common/hooks/useObjectUrl'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import type { MediaTileSet } from 'fragmentarium/domain/media'

import { Tile, visibleTiles } from 'fragmentarium/ui/images/visibleTiles'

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

function observeViewport(
  context: ReturnType<typeof useTransformContext>,
  element: HTMLDivElement | null,
  update: () => void,
) {
  const unsubscribe = context.onChange(update)
  const resize = new ResizeObserver(update)
  for (const target of [element, context.wrapperComponent]) {
    if (target) resize.observe(target)
  }
  update()
  return () => {
    unsubscribe()
    resize.disconnect()
  }
}

function useTileReadiness(onPending: Props['onPending']) {
  const decoded = useRef(new Set<string>())
  const required = useRef<Set<string> | null>(null)

  const trackTiles = React.useCallback(
    (next: Tile[]) => {
      const keys = new Set(next.map(tileKey))
      for (const key of decoded.current) {
        if (!keys.has(key)) decoded.current.delete(key)
      }
      required.current = keys
      onPending?.(keys.size !== decoded.current.size)
    },
    [onPending],
  )
  function markDecoded(tile: Tile) {
    const key = tileKey(tile)
    const keys = required.current
    if (!keys || keys.has(key)) decoded.current.add(key)
    if (keys && keys.size === decoded.current.size) onPending?.(false)
  }
  return { required, trackTiles, markDecoded }
}

export default function MediaTileLayer(props: Props): JSX.Element {
  const context = useTransformContext()
  const layer = useRef<HTMLDivElement>(null)
  const [ratio, setRatio] = useState({ x: 1, y: 1 })
  const [visible, setVisible] = useState<Tile[]>([])
  const { tiles, previewWidth, onLimit, onPending } = props
  const { required, markDecoded, trackTiles } = useTileReadiness(onPending)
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
          const next = visibleTiles(tiles, previewWidth, image, viewport, {
            density: window.devicePixelRatio || 1,
            onLimit,
          })
          trackTiles(next)
          setVisible(next)
        }
      }, 80)
    }
    const detach = observeViewport(context, layer.current, update)
    return () => {
      clearTimeout(timer)
      detach()
    }
  }, [context, tiles, previewWidth, onLimit, onPending, required, trackTiles])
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
              markDecoded(tile)
            }}
            source={props}
            tile={tile}
          />
        ))}
      </div>
    </div>
  )
}
