import React from 'react'
import _ from 'lodash'
import { ArchivalVersion } from 'corpus/domain/text'

function formatDate(date: string): string {
  const parsed = new Date(date)
  return isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
}

export default function ArchivalVersions({
  versions,
}: {
  versions: ReadonlyArray<ArchivalVersion>
}): JSX.Element {
  return (
    <section className="text-view__archival-versions">
      <p>
        Numbered PDF versions of the whole edition, archived each time it
        changes.
      </p>
      <ul>
        {_.orderBy(versions, 'version', 'desc').map(
          ({ version, date, url, doi }) => (
            <li key={version}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                Version {version}
              </a>{' '}
              ({formatDate(date)})
              {doi && (
                <>
                  {', DOI: '}
                  <a
                    href={`https://doi.org/${doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {doi}
                  </a>
                </>
              )}
            </li>
          ),
        )}
      </ul>
    </section>
  )
}
