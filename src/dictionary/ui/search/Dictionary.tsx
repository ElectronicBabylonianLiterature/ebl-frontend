import React, { useMemo } from 'react'
import { useLocation } from 'react-router-dom'

import WordSearchForm from 'dictionary/ui/search/WordSearchForm'
import WordSearch from 'dictionary/ui/search/WordSearch'
import SessionContext from 'auth/SessionContext'
import { Session } from 'auth/Session'
import WordService from 'dictionary/application/WordService'
import { hasCriteria } from 'dictionary/domain/wordQuery'
import parseWordQuery from 'dictionary/application/parseWordQuery'

export default function Dictionary({
  wordService,
}: {
  wordService: WordService
}): JSX.Element {
  const location = useLocation()
  const query = useMemo(
    () => parseWordQuery(location.search),
    [location.search],
  )

  return (
    <SessionContext.Consumer>
      {(session: Session): JSX.Element =>
        session.isAllowedToReadWords() ? (
          <>
            <WordSearchForm query={query} wordService={wordService} />
            {hasCriteria(query) && (
              <WordSearch query={query} wordService={wordService} />
            )}
          </>
        ) : (
          <p>Please log in to browse the Dictionary.</p>
        )
      }
    </SessionContext.Consumer>
  )
}
