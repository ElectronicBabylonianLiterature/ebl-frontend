import React from 'react'
import { render, screen } from '@testing-library/react'
import BibliographyEntry from 'bibliography/domain/BibliographyEntry'
import MediaReferences from 'fragmentarium/ui/images/MediaReferences'
import { mediaFixture } from 'fragmentarium/ui/images/gallery.testSupport'
import {
  bibliographyEntryFactory,
  referenceFactory,
} from 'test-support/bibliography-fixtures'

const entry = bibliographyEntryFactory.build()

test('renders nothing without references', () => {
  const { container } = render(
    <MediaReferences media={mediaFixture()} fragmentReferences={[]} />,
  )
  expect(container).toBeEmptyDOMElement()
})

test('cites a reference known to the fragment with its pages', () => {
  const fragmentReference = referenceFactory.build(
    {},
    { associations: { document: entry } },
  )
  render(
    <MediaReferences
      media={mediaFixture({
        type: 'COPY',
        references: [{ id: entry.id, pages: '23' }],
      })}
      fragmentReferences={[fragmentReference]}
    />,
  )
  const list = screen.getByRole('list', { name: 'Media references' })
  expect(list).toHaveTextContent(entry.primaryAuthor)
  expect(list).toHaveTextContent('23')
})

test('shows unknown references by id, pages and notes', () => {
  render(
    <MediaReferences
      media={mediaFixture({
        references: [
          { id: 'unknown2020', pages: '5', notes: 'plate' },
          { id: 'bare2021' },
        ],
      })}
      fragmentReferences={[]}
    />,
  )
  expect(screen.getByText('unknown2020, 5 [plate]')).toBeVisible()
  expect(screen.getByText('bare2021')).toBeVisible()
})

test('cites a redirected reference and shows its notes without pages', () => {
  const fragmentReference = referenceFactory
    .build({}, { associations: { document: entry } })
    .withIdentity('redirected2019')
  render(
    <MediaReferences
      media={mediaFixture({
        type: 'COPY',
        references: [{ id: 'redirected2019', notes: 'plate' }],
      })}
      fragmentReferences={[fragmentReference]}
    />,
  )
  const list = screen.getByRole('list', { name: 'Media references' })
  expect(list).toHaveTextContent(entry.primaryAuthor)
  expect(list).toHaveTextContent('[plate]')
  expect(list).not.toHaveTextContent('redirected2019')
})

test('falls back to the id when the fragment reference is unresolved', () => {
  const fragmentReference = referenceFactory
    .build({}, { associations: { document: entry } })
    .withIdentity('missing2019', true)
  render(
    <MediaReferences
      media={mediaFixture({ references: [{ id: 'missing2019' }] })}
      fragmentReferences={[fragmentReference]}
    />,
  )
  expect(screen.getByText('missing2019')).toBeVisible()
})

test('falls back to the id when the fragment reference has no document id', () => {
  const fragmentReference = referenceFactory
    .build({}, { associations: { document: new BibliographyEntry({}) } })
    .withIdentity('blank2019')
  render(
    <MediaReferences
      media={mediaFixture({ references: [{ id: 'blank2019', pages: '7' }] })}
      fragmentReferences={[fragmentReference]}
    />,
  )
  expect(screen.getByText('blank2019, 7')).toBeVisible()
})

test('cites by the resolved document id of a redirected reference', () => {
  const fragmentReference = referenceFactory
    .build({}, { associations: { document: entry } })
    .withIdentity('old2019')
  render(
    <MediaReferences
      media={mediaFixture({ references: [{ id: entry.id, pages: '9' }] })}
      fragmentReferences={[fragmentReference]}
    />,
  )
  const list = screen.getByRole('list', { name: 'Media references' })
  expect(list).toHaveTextContent(entry.primaryAuthor)
  expect(list).not.toHaveTextContent(entry.id)
})
