import React from 'react'
import { useLocation } from 'react-router-dom'
import { useHistory } from 'router/compat'
import { updatePaginationSearchParam } from 'fragmentarium/ui/search/pagination'

export default function useClampPageIndex(
  pageIndex: number,
  lastPageIndex: number | null,
  paginationURLParam: string,
): boolean {
  const location = useLocation()
  const history = useHistory()
  const outOfRange = lastPageIndex !== null && pageIndex > lastPageIndex
  const search = outOfRange
    ? `?${updatePaginationSearchParam(location.search, paginationURLParam, lastPageIndex)}`
    : location.search

  React.useEffect(() => {
    if (search !== location.search) {
      history.replace({
        pathname: location.pathname,
        search,
        hash: location.hash,
      })
    }
  }, [history, location, search])

  return outOfRange
}
