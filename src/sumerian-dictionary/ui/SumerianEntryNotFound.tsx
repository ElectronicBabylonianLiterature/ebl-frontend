import React from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from 'http/ApiClient'
import { sumerianDictionaryPath } from 'sumerian-dictionary/ui/sumerianDictionaryPage'

const notFoundStatus = 404

export function isEntryNotFound(error: Error): boolean {
  return error instanceof ApiError && error.status === notFoundStatus
}

export default function SumerianEntryNotFound({
  id,
}: {
  id: string
}): JSX.Element {
  return (
    <div className="SumerianDictionary">
      <h2>Entry not found</h2>
      <p>
        The Sumerian Dictionary has no entry with the id <code>{id}</code>.
      </p>
      <p>
        <Link to={sumerianDictionaryPath}>Search the Sumerian Dictionary</Link>
      </p>
    </div>
  )
}
