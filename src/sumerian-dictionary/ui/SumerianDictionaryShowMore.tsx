import React from 'react'
import { Button, Spinner } from 'react-bootstrap'
import { formatCount } from 'sumerian-dictionary/domain/sumerianWordHelpers'

export default function SumerianDictionaryShowMore({
  remaining,
  loading,
  onShowMore,
}: {
  remaining: number
  loading: boolean
  onShowMore: () => void
}): JSX.Element {
  return (
    <div className="SumerianDictionary__more">
      <Button
        variant="outline-primary"
        aria-busy={loading}
        aria-disabled={loading}
        onClick={(): void => {
          if (!loading) {
            onShowMore()
          }
        }}
      >
        {loading ? (
          <>
            <Spinner
              as="span"
              animation="border"
              size="sm"
              aria-hidden="true"
              className="me-2"
            />
            Loading more…
          </>
        ) : (
          `Show more (${formatCount(remaining)} left)`
        )}
      </Button>
    </div>
  )
}
