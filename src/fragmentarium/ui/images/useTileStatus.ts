import { useCallback, useState } from 'react'
import { requiresMediaRefresh } from 'fragmentarium/ui/images/PreviewFailure'

interface TileStatusProps {
  mediaId: string
  missingTile?: boolean
  onFailure: (error: Error) => void
  onRefresh?: (mediaId: string, missingTile?: boolean) => void
}

export default function useTileStatus(props: TileStatusProps) {
  const { onFailure, onRefresh, mediaId } = props
  const [limited, setLimited] = useState(false)
  const [tileError, setTileError] = useState(props.missingTile ?? false)
  const showTileError = useCallback(
    (error?: Error) => {
      if (requiresMediaRefresh(error)) {
        if (error.status === 404 && onRefresh) onRefresh(mediaId, true)
        else onFailure(error)
      } else {
        setTileError(true)
      }
    },
    [onFailure, onRefresh, mediaId],
  )

  return { limited, setLimited, tileError, setTileError, showTileError }
}
