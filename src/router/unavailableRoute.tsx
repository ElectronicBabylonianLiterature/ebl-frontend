import React from 'react'
import { Link, useLocation } from 'react-router-dom'

export default function unavailableRoute(section: string) {
  function UnavailableRoute(): JSX.Element {
    const { pathname, search, hash } = useLocation()
    return (
      <main className="container my-5">
        <p role="alert">Could not load the {section}.</p>
        <Link to={{ pathname, search, hash }} reloadDocument>
          Reload this page
        </Link>{' '}
        or <Link to="/">go to the homepage</Link>.
      </main>
    )
  }
  return { default: UnavailableRoute }
}
