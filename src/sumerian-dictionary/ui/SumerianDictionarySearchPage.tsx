import React, { useContext, useState } from 'react'
import { useLocation } from 'react-router-dom'
import SessionContext from 'auth/SessionContext'
import SumerianDictionaryService from 'sumerian-dictionary/application/SumerianDictionaryService'
import SumerianDictionaryAbout from 'sumerian-dictionary/ui/SumerianDictionaryAbout'
import SumerianDictionaryDevelopmentNotice from 'sumerian-dictionary/ui/SumerianDictionaryDevelopmentNotice'
import SumerianDictionarySearchForm from 'sumerian-dictionary/ui/SumerianDictionarySearchForm'
import SumerianDictionarySearch from 'sumerian-dictionary/ui/SumerianDictionarySearch'
import {
  SumerianDictionaryFeaturedEntries,
  SumerianDictionaryStatisticsBar,
} from 'sumerian-dictionary/ui/SumerianDictionaryOverview'
import { SumerianDictionaryAccess } from 'sumerian-dictionary/ui/SumerianDictionaryAccess'
import { parseSumerianSearch } from 'sumerian-dictionary/ui/sumerianDictionaryPage'
import 'signs/ui/display/CuneiformFonts.css'
import 'sumerian-dictionary/ui/SumerianDictionary.sass'

function SumerianDictionaryIntroduction(): JSX.Element {
  return (
    <p className="SumerianDictionary__introduction">
      The Sumerian Dictionary unites the Sumerian lexicon of two reference
      works: Pascal Attinger&apos;s <i>Glossaire sumérien–français</i> and the
      electronic Pennsylvania Sumerian Dictionary (ePSD2). Where a match exists,
      the entry brings the two sources together: French and English meanings,
      attested spellings with their frequencies, the signs they are written
      with, compounds, and the literary passages that cite the lemma.
    </p>
  )
}

function AuthorizedSearchPage({
  sumerianDictionaryService,
}: {
  sumerianDictionaryService: SumerianDictionaryService
}): JSX.Element {
  const location = useLocation()
  const state = parseSumerianSearch(location.search)
  const [status, setStatus] = useState('')
  const session = useContext(SessionContext)
  return (
    <div className="SumerianDictionary SumerianDictionary--search">
      <SumerianDictionaryDevelopmentNotice />
      <SumerianDictionaryAbout>
        <SumerianDictionaryIntroduction />
        <SumerianDictionaryStatisticsBar
          sumerianDictionaryService={sumerianDictionaryService}
        />
      </SumerianDictionaryAbout>
      <SumerianDictionarySearchForm state={state} />
      <p className="SumerianDictionary__status" role="status">
        {status}
      </p>
      {state.query ? (
        <SumerianDictionarySearch
          state={state}
          submission={location.key}
          session={session}
          sumerianDictionaryService={sumerianDictionaryService}
          onStatus={setStatus}
        />
      ) : (
        <SumerianDictionaryFeaturedEntries
          sumerianDictionaryService={sumerianDictionaryService}
        />
      )}
    </div>
  )
}

export default function SumerianDictionarySearchPage({
  sumerianDictionaryService,
}: {
  sumerianDictionaryService: SumerianDictionaryService
}): JSX.Element {
  return (
    <SumerianDictionaryAccess>
      <AuthorizedSearchPage
        sumerianDictionaryService={sumerianDictionaryService}
      />
    </SumerianDictionaryAccess>
  )
}
