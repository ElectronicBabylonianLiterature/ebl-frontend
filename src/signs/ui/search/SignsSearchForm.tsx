import React from 'react'
import { SignQuery } from 'signs/domain/Sign'
import ReadingSearchForm from 'signs/ui/search/ReadingSearchForm'
import CatalogueSearchForm from 'signs/ui/search/CatalogueSearchForm'

interface Props {
  signQuery: Partial<SignQuery>
  sign: string | undefined
}

function SignsSearchForm({ sign, signQuery }: Props): JSX.Element {
  return (
    <>
      <ReadingSearchForm sign={sign} signQuery={signQuery} />
      <CatalogueSearchForm signQuery={signQuery} />
    </>
  )
}

export default SignsSearchForm
